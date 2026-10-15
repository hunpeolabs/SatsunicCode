import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<long[]> intervals(Object raw){List<long[]> a=new ArrayList<>();for(Object x:list(raw))a.add(arr(x));return a;}
static List<Object> ranges(List<long[]> a){List<Object> out=new ArrayList<>();for(long[] r:a)out.add(boxed(r));return out;}

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<long[]> a=intervals(d.get("intervals"));a.sort(Comparator.comparingLong(x->x[0]));long[] queries=arr(d.get("queries")),answer=new long[queries.length];Integer[] order=new Integer[queries.length];for(int i=0;i<order.length;i++)order[i]=i;Arrays.sort(order,Comparator.comparingLong(i->queries[i]));PriorityQueue<long[]> q=new PriorityQueue<>((x,y)->x[0]==y[0]?Long.compare(x[1],y[1]):Long.compare(x[0],y[0]));int i=0;for(int j:order){long x=queries[j];while(i<a.size()&&a.get(i)[0]<=x){long[] r=a.get(i++);q.add(new long[]{r[1]-r[0]+1,r[1]});}while(!q.isEmpty()&&q.peek()[1]<x)q.remove();answer[j]=q.isEmpty()?-1:q.peek()[0];}return boxed(answer);
    }
}
