import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<List<Integer>> adj(int n,Object raw,boolean directed){List<List<Integer>> a=new ArrayList<>();for(int i=0;i<n;i++)a.add(new ArrayList<>());for(Object x:list(raw)){long[] e=arr(x);a.get((int)e[0]).add((int)e[1]);if(!directed)a.get((int)e[1]).add((int)e[0]);}return a;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int n=(int)num(d.get("n"));List<List<List<Integer>>> a=List.of(adj(n,d.get("redEdges"),true),adj(n,d.get("blueEdges"),true));int[][] dist=new int[n][2];for(int[] row:dist)Arrays.fill(row,-1);dist[0][0]=dist[0][1]=0;List<int[]> q=new ArrayList<>();q.add(new int[]{0,0});q.add(new int[]{0,1});for(int i=0;i<q.size();i++){int[] t=q.get(i);int color=1-t[1];for(int v:a.get(color).get(t[0]))if(dist[v][color]<0){dist[v][color]=dist[t[0]][t[1]]+1;q.add(new int[]{v,color});}}List<Object> out=new ArrayList<>();for(int[] r:dist)out.add(r[0]<0?r[1]:r[1]<0?r[0]:Math.min(r[0],r[1]));return out;
    }
}
