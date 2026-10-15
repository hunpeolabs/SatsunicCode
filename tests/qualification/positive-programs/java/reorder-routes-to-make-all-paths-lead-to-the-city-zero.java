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
int n=(int)num(d.get("n"));List<List<int[]>> graph=new ArrayList<>();for(int i=0;i<n;i++)graph.add(new ArrayList<>());for(Object raw:list(d.get("connections"))){long[] e=arr(raw);int a=(int)e[0],b=(int)e[1];graph.get(a).add(new int[]{b,1});graph.get(b).add(new int[]{a,0});}boolean[] seen=new boolean[n];List<Integer> q=new ArrayList<>();q.add(0);seen[0]=true;int cost=0;for(int i=0;i<q.size();i++)for(int[] e:graph.get(q.get(i)))if(!seen[e[0]]){seen[e[0]]=true;q.add(e[0]);cost+=e[1];}return cost;
    }
}
