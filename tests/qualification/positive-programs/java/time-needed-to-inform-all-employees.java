import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[]parent=arr(d.get("manager")),times=arr(d.get("informTime"));List<List<Integer>>children=new ArrayList<>();for(int i=0;i<parent.length;i++)children.add(new ArrayList<>());for(int i=0;i<parent.length;i++)if(parent[i]>=0)children.get((int)parent[i]).add(i);List<long[]>q=new ArrayList<>();q.add(new long[]{num(d.get("head")),0});long best=0;for(int i=0;i<q.size();i++){long[]v=q.get(i);best=Math.max(best,v[1]);for(int c:children.get((int)v[0]))q.add(new long[]{c,v[1]+times[(int)v[0]]});}return best;
    }
}
